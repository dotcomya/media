package fr.nous3.reveil;

import java.net.URI;

/** Lecture du lien ouvert par Nous 3 : nous3://minuteur?minutes=150 (sans dépendre d'Android, pour les tests). */
final class Lien {
    /** Au plus 24 h : au-delà, ce n'est plus un minuteur de repas. */
    static final int MAX_MINUTES = 24 * 60;

    private Lien() {}

    /** Durée du minuteur en secondes, ou 0 si le lien n'est pas un lien de minuteur valable. */
    static int secondes(String lien) {
        if (lien == null) return 0;
        try {
            URI uri = new URI(lien);
            if (!"nous3".equals(uri.getScheme()) || !"minuteur".equals(uri.getHost()) || uri.getQuery() == null) return 0;
            for (String paire : uri.getQuery().split("&")) {
                if (!paire.startsWith("minutes=")) continue;
                int minutes = Integer.parseInt(paire.substring("minutes=".length()));
                return minutes < 1 ? 0 : Math.min(minutes, MAX_MINUTES) * 60;
            }
        } catch (Exception e) {
            return 0;
        }
        return 0;
    }

    /** « 2 h 30 », « 45 min », « 1 h » */
    static String duree(int secondes) {
        int minutes = secondes / 60;
        int h = minutes / 60;
        int m = minutes % 60;
        if (h == 0) return m + " min";
        return m == 0 ? h + " h" : h + " h " + (m < 10 ? "0" : "") + m;
    }
}
