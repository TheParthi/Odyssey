import java.util.*;

class Solution {
    private static long getWidth(long fontSize, char ch) {
        long x = fontSize * (1 + (ch - 97) % 3);
        return Math.floorDiv(x + 1, 2L);
    }

    private static long getHeight(long fontSize) {
        return fontSize + 2;
    }

    private static boolean fits(String text, int w, int h, int f) {
        if (getHeight(f) > h) return false;
        long width = 0;
        for (int k = 0; k < text.length(); k++) {
            width += getWidth(f, text.charAt(k));
            if (width > w) return false;
        }
        return true;
    }

    public int solve(String text, int w, int h, int[] fonts) {
        int lo = 0, hi = fonts.length - 1, best = -1;
        while (lo <= hi) {
            int mid = (lo + hi) / 2;
            if (fits(text, w, h, fonts[mid])) { best = fonts[mid]; lo = mid + 1; }
            else hi = mid - 1;
        }
        return best;
    }
}
