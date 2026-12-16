import java.util.*;

class Solution {
    public int solve(String[] image, int x, int y) {
        int top = image.length;
        int bottom = -1;
        int left = image[0].length();
        int right = -1;
        for (int r = 0; r < image.length; r++) {
            for (int c = 0; c < image[0].length(); c++) {
                if (image[r].charAt(c) == '1') {
                    top = Math.min(top, r);
                    bottom = Math.max(bottom, r);
                    left = Math.min(left, c);
                    right = Math.max(right, c);
                }
            }
        }
        return (bottom - top + 1) * (right - left + 1);
    }
}
