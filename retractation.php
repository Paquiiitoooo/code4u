<?php
/**
 * Rétractation en ligne : prévient Code4U et envoie au client un accusé de réception
 * avec le contenu, la date et l'heure de sa demande.
 */
header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('Cache-Control: no-store');

function repondre(bool $ok, string $message, int $code = 200): void {
    http_response_code($code);
    echo json_encode(['success' => $ok, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

/** Cinq demandes par heure et par adresse IP, sans enregistrer l'adresse en clair. */
function tropDeDemandes(): bool {
    $fichier = sys_get_temp_dir() . '/c4u_retractation_' . hash('sha256', __DIR__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
    $handle = @fopen($fichier, 'c+');
    if (!$handle) return false;
    flock($handle, LOCK_EX);
    $essais = array_filter(explode(',', (string)stream_get_contents($handle)), fn($t) => (int)$t > time() - 3600);
    $trop = count($essais) >= 5;
    if (!$trop) {
        $essais[] = time();
        ftruncate($handle, 0);
        rewind($handle);
        fwrite($handle, implode(',', $essais));
    }
    fclose($handle);
    return $trop;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') repondre(false, 'Méthode non autorisée.', 405);
$origine = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origine !== '' && parse_url($origine, PHP_URL_HOST) !== explode(':', $_SERVER['HTTP_HOST'] ?? '')[0]) {
    repondre(false, 'Origine refusée.', 403);
}
// Champ invisible : seul un robot le remplit.
if (trim((string)($_POST['website'] ?? '')) !== '') repondre(true, 'Demande reçue.');

$champ = function (string $nom, int $max): string {
    $valeur = $_POST[$nom] ?? '';
    return is_string($valeur) ? mb_substr(trim((string)preg_replace('/[\p{C}\s]+/u', ' ', $valeur)), 0, $max) : '';
};
$nom = $champ('name', 120);
$contrat = $champ('contract', 120);
$email = $champ('email', 190);
if ($nom === '' || $contrat === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    repondre(false, 'Indiquez votre nom, le contrat et une adresse e-mail valide.', 422);
}
if (tropDeDemandes()) {
    repondre(false, 'Trop de demandes en une heure. Écrivez à contact@code4u.fr : votre demande compte dès l’envoi.', 429);
}

define('SANS_SESSION', true);
require_once __DIR__ . '/admin/config/config.php';
require_once __DIR__ . '/admin/includes/smtp.php';

$e = fn(string $texte): string => htmlspecialchars($texte, ENT_QUOTES, 'UTF-8');
$date = (new DateTime('now', new DateTimeZone('Europe/Paris')))->format('d/m/Y à H:i:s') . ' (heure de Paris)';
$contenu = '<p>Déclaration : « Je vous notifie ma rétractation du contrat ci-dessous. »</p>'
    . '<ul><li>Nom : ' . $e($nom) . '</li><li>Contrat : ' . $e($contrat) . '</li>'
    . '<li>E-mail : ' . $e($email) . '</li><li>Envoyée le : ' . $date . '</li></ul>';
$envoyer = function (string $a, string $sujet, string $html): bool {
    if (IS_LOCAL) {
        error_log('[retractation DEV] a=' . $a . ' | ' . $sujet . ' | ' . strip_tags($html));
        return true;
    }
    return portalSmtpSend($a, $sujet, '<!doctype html><html lang="fr"><meta charset="utf-8"><body>' . $html . '</body></html>');
};

$recue = $envoyer('contact@code4u.fr', 'Rétractation reçue : ' . $contrat, $contenu . '<p>Remboursement à faire au plus tard 14 jours après cette date si le droit s’applique.</p>');
$accuse = $envoyer($email, 'Accusé de réception de votre rétractation', '<p>Bonjour,</p><p>Code4U a bien reçu votre demande de rétractation.</p>' . $contenu
    . '<p>Gardez cet e-mail : il prouve le contenu, la date et l’heure de votre demande. Pour toute question : contact@code4u.fr.</p>');

if (!$recue) {
    repondre(false, 'L’envoi a échoué. Écrivez à contact@code4u.fr : votre demande compte dès l’envoi de cet e-mail.', 502);
}
repondre(true, 'Rétractation enregistrée le ' . $date . '. ' . ($accuse
    ? 'L’accusé de réception part vers ' . $email . '.'
    : 'L’accusé de réception n’a pas pu partir : notez cette date, Code4U vous répondra.'));
