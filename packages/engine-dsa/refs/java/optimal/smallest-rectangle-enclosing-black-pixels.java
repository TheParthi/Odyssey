import java.util.*;

class Solution {
    private String[] image;

    private int searchCols(int lo, int hi, boolean wantBlack) {
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            boolean black = false;
            for (String row : image) if (row.charAt(mid) == '1') { black = true; break; }
            if (black == wantBlack) hi = mid; else lo = mid + 1;
        }
        return lo;
    }

    private int searchRows(int lo, int hi, boolean wantBlack) {
        while (lo < hi) {
            int mid = (lo + hi) / 2;
            if ((image[mid].indexOf('1') >= 0) == wantBlack) hi = mid; else lo = mid + 1;
        }
        return lo;
    }

    public int solve(String[] image, int x, int y) {
        this.image = image;
        int m = image.length, n = image[0].length();
        int left = searchCols(0, y, true), right = searchCols(y + 1, n, false);
        int top = searchRows(0, x, true), bottom = searchRows(x + 1, m, false);
        return (right - left) * (bottom - top);
    }
}
