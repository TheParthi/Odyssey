import java.util.*;

class Solution {
    public int solve(String text, int w, int h, int[] fonts) {
        for (int i = fonts.length - 1; i >= 0; i--) {
            int f = fonts[i];
            int height = getHeight(f);
            long width = 0;
            for (int k = 0; k < text.length(); k++) {
                width += getWidth(f, text.charAt(k));
            }
            if (height <= h && width <= w) {
                return f;
            }
        }
        return -1;
    }

    private int getWidth(int fontSize, char ch) {
        int factor = 1 + (ch - 'a') % 3;
        return (fontSize * factor + 1) / 2;
    }

    private int getHeight(int fontSize) {
        return fontSize + 2;
    }
}
