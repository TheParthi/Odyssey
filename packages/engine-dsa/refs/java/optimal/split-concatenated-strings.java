import java.util.*;

class Solution {
    public String solve(String[] strs) {
        int n = strs.length;
        String[] big = new String[n];
        for (int i = 0; i < n; i++) {
            String r = new StringBuilder(strs[i]).reverse().toString();
            big[i] = r.compareTo(strs[i]) > 0 ? r : strs[i];
        }
        String best = "";
        for (int i = 0; i < n; i++) {
            StringBuilder rb = new StringBuilder();
            for (int k = i + 1; k < n; k++) rb.append(big[k]);
            for (int k = 0; k < i; k++) rb.append(big[k]);
            String rest = rb.toString();
            for (String piece : new String[] { big[i], new StringBuilder(big[i]).reverse().toString() }) {
                for (int j = 0; j < piece.length(); j++) {
                    String cand = piece.substring(j) + rest + piece.substring(0, j);
                    if (cand.compareTo(best) > 0) best = cand;
                }
            }
        }
        return best;
    }
}
