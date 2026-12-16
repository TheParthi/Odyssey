import java.util.*;

class Solution {
    public int solve(int l, int r) {
        int count = 0;
        for (int x = l; x <= r; x++) {
            int sum = 0;
            for (int t = x; t > 0; t /= 10) sum += t % 10;
            if (isGood(x) || isGood(sum)) count++;
        }
        return count;
    }

    private boolean isGood(int num) {
        String text = Integer.toString(num);
        boolean up = true, down = true;
        for (int i = 1; i < text.length(); i++) {
            if (text.charAt(i) <= text.charAt(i - 1)) up = false;
            if (text.charAt(i) >= text.charAt(i - 1)) down = false;
        }
        return up || down;
    }
}
