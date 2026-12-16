package fr.nous3.reveil;

/** Tests de la lecture du lien (Java seul, sans Android) : java -cp … fr.nous3.reveil.LienTest */
public class LienTest {
    private static int echecs = 0;

    private static void verifie(String nom, Object attendu, Object obtenu) {
        boolean ok = attendu.equals(obtenu);
        if (!ok) echecs++;
        System.out.println((ok ? "OK   " : "FAIL ") + nom + (ok ? "" : " — attendu " + attendu + ", obtenu " + obtenu));
    }

    public static void main(String[] args) {
        verifie("150 min", 150 * 60, Lien.secondes("nous3://minuteur?minutes=150"));
        verifie("1 min (essai)", 60, Lien.secondes("nous3://minuteur?minutes=1"));
        verifie("autres paramètres ignorés", 90 * 60, Lien.secondes("nous3://minuteur?de=nous3&minutes=90"));
        verifie("plafonné à 24 h", 24 * 3600, Lien.secondes("nous3://minuteur?minutes=99999"));
        verifie("0 refusé", 0, Lien.secondes("nous3://minuteur?minutes=0"));
        verifie("négatif refusé", 0, Lien.secondes("nous3://minuteur?minutes=-5"));
        verifie("pas un nombre", 0, Lien.secondes("nous3://minuteur?minutes=abc"));
        verifie("autre hôte", 0, Lien.secondes("nous3://alarme?minutes=150"));
        verifie("autre schéma", 0, Lien.secondes("https://minuteur?minutes=150"));
        verifie("sans paramètre", 0, Lien.secondes("nous3://minuteur"));
        verifie("lien absent", 0, Lien.secondes(null));
        verifie("durée 2 h 30", "2 h 30", Lien.duree(150 * 60));
        verifie("durée 2 h 05", "2 h 05", Lien.duree(125 * 60));
        verifie("durée 45 min", "45 min", Lien.duree(45 * 60));
        verifie("durée 3 h", "3 h", Lien.duree(180 * 60));
        System.out.println(echecs == 0 ? "\nTous les tests passent." : "\n" + echecs + " échec(s).");
        if (echecs > 0) System.exit(1);
    }
}
