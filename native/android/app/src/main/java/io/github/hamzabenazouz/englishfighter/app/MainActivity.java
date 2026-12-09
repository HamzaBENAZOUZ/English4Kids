package io.github.hamzabenazouz.englishfighter.app;

import android.content.Intent;
import android.os.Bundle;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginHandle;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(EnglishFighterPlugin.class);
        super.onCreate(savedInstanceState);
        handleShare(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        handleShare(intent);
    }

    private void handleShare(Intent intent) {
        if (!EnglishFighterPlugin.receiveShare(this, intent)) return;
        // évite de retraiter le même partage après une rotation
        intent.setAction(Intent.ACTION_MAIN);
        if (bridge == null) return;
        PluginHandle h = bridge.getPlugin("EnglishFighter");
        if (h != null && h.getInstance() instanceof EnglishFighterPlugin) {
            ((EnglishFighterPlugin) h.getInstance()).notifyShared();
        }
    }
}
