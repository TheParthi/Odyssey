class Solution {
    public String solve(String s1, String s2) {
        if (s1.contains(s2)) return s1;
        if (s2.contains(s1)) return s2;
        String[][] pairs = {{s1, s2}, {s2, s1}};
        String best = "";
        for (String[] pair : pairs) {
            String a = pair[0], b = pair[1];
            for (int t = 0; t < Math.min(a.length(), b.length()); t++) {
                if (a.endsWith(b.substring(0, t))) {
                    String cand = a + b.substring(t);
                    if (best.isEmpty() || cand.length() < best.length() || (cand.length() == best.length() && cand.compareTo(best) < 0)) best = cand;
                }
            }
        }
        return best;
    }
}
