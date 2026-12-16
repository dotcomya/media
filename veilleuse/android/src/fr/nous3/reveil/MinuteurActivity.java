package fr.nous3.reveil;

import android.app.Activity;
import android.net.Uri;
import android.os.Bundle;

/** Ouverte par Nous 3 (nous3://minuteur?minutes=150) : lance le minuteur et se referme aussitôt. */
public class MinuteurActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Uri lien = getIntent().getData();
        int secondes = Lien.secondes(lien == null ? null : lien.toString());
        if (secondes > 0) Minuteur.lancer(this, secondes);
        // Thème sans écran : il faut se refermer avant d'être affichée.
        finish();
    }
}
