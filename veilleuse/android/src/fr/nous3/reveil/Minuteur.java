package fr.nous3.reveil;

import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.provider.AlarmClock;
import android.widget.Toast;

/** Demande à l'Horloge un minuteur, lancé tout de suite et sans passer par son écran. */
final class Minuteur {
    private Minuteur() {}

    static void lancer(Context context, int secondes) {
        Intent intent = new Intent(AlarmClock.ACTION_SET_TIMER)
                .putExtra(AlarmClock.EXTRA_LENGTH, secondes)
                .putExtra(AlarmClock.EXTRA_SKIP_UI, true)
                .putExtra(AlarmClock.EXTRA_MESSAGE, "Prochain repas · Nous 3");
        try {
            context.startActivity(intent);
            Toast.makeText(context.getApplicationContext(), "Réveil dans " + Lien.duree(secondes), Toast.LENGTH_LONG).show();
        } catch (ActivityNotFoundException e) {
            Toast.makeText(context.getApplicationContext(), "Aucune app Horloge ne peut lancer de minuteur sur ce téléphone.", Toast.LENGTH_LONG).show();
        }
    }
}
