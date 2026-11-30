package fr.tifanature.app;

import android.os.Bundle;

import com.getcapacitor.BridgeActivity;

import fr.tifanature.app.silence.SilencePlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(SilencePlugin.class);   /* vidéos « Silence, ça pousse ! » sans pub */
        super.onCreate(savedInstanceState);
    }
}
