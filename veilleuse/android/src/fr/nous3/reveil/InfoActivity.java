package fr.nous3.reveil;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Ouverte depuis l'icône : à quoi sert l'appli, un essai d'une minute, et un lien vers Nous 3. */
public class InfoActivity extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        int pad = (int) (24 * getResources().getDisplayMetrics().density);
        LinearLayout page = new LinearLayout(this);
        page.setOrientation(LinearLayout.VERTICAL);
        page.setGravity(Gravity.CENTER_VERTICAL);
        page.setPadding(pad, pad, pad, pad);

        TextView titre = new TextView(this);
        titre.setText("Nous 3 Réveil");
        titre.setTextSize(26);
        titre.setTypeface(Typeface.DEFAULT_BOLD);
        page.addView(titre);

        TextView texte = new TextView(this);
        texte.setText("Cette petite appli permet à Nous 3 de lancer le minuteur de l'Horloge après chaque tétée ou "
                + "biberon : un vrai réveil, qui sonne même si le téléphone est en silencieux.\n\n"
                + "Rien à faire ici : utilisez Nous 3 comme d'habitude.");
        texte.setTextSize(17);
        texte.setPadding(0, pad / 2, 0, pad);
        page.addView(texte);

        Button essai = new Button(this);
        essai.setText("Essayer : minuteur d'1 minute");
        essai.setOnClickListener(v -> Minuteur.lancer(this, 60));
        page.addView(essai);

        Button ouvrir = new Button(this);
        ouvrir.setText("Ouvrir Nous 3");
        ouvrir.setOnClickListener(v -> startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("https://dotcomya.github.io/media/"))));
        page.addView(ouvrir);

        setContentView(page);
    }
}
