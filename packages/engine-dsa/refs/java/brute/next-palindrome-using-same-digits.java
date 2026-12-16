import java.util.*;

class Solution {
    private String num;
    private char[] half;
    private String mid;
    private boolean[] used;
    private StringBuilder pick;
    private String best;

    public String solve(String num) {
        int n = num.length();
        this.num = num;
        this.half = num.substring(0, n / 2).toCharArray();
        this.mid = n % 2 == 1 ? num.substring(n / 2, n / 2 + 1) : "";
        this.used = new boolean[half.length];
        this.pick = new StringBuilder();
        this.best = "";
        build();
        return best;
    }

    private void build() {
        if (pick.length() == half.length) {
            String left = pick.toString();
            String cand = left + mid + new StringBuilder(left).reverse();
            if (cand.compareTo(num) > 0 && (best.isEmpty() || cand.compareTo(best) < 0)) best = cand;
            return;
        }
        for (int k = 0; k < half.length; k++) {
            if (used[k]) continue;
            used[k] = true;
            pick.append(half[k]);
            build();
            pick.deleteCharAt(pick.length() - 1);
            used[k] = false;
        }
    }
}
