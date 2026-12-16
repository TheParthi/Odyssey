class Solution {
    String smallest(int rest) {
        if (rest == 1) return "";
        String best = null;
        for (int d = 2; d <= 9; d++) {
            if (rest % d != 0) continue;
            String tail = smallest(rest / d);
            if (tail == null) continue;
            String cand = d + tail;
            if (best == null || cand.length() < best.length() || (cand.length() == best.length() && cand.compareTo(best) < 0)) best = cand;
        }
        return best;
    }
    public int solve(int num) {
        if (num < 10) return num;
        String s = smallest(num);
        if (s == null) return 0;
        if (s.length() > 10) return 0;
        long x = Long.parseLong(s);
        return x > 2147483647L ? 0 : (int) x;
    }
}
