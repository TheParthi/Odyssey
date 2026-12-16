import java.util.*;

class Solution {
    public String solve(String word, int numFriends) {
        if (numFriends == 1) return word;
        int n = word.length();
        int len = n - numFriends + 1;
        String best = "";
        for (int i = 0; i < n; i++) {
            String cand = word.substring(i, Math.min(n, i + len));
            if (cand.compareTo(best) > 0) best = cand;
        }
        return best;
    }
}
