import java.util.*;

class Solution {
    private static boolean isPred(String a, String b) {
        if (a.length() + 1 != b.length()) return false;
        for (int k = 0; k < b.length(); k++) if ((b.substring(0, k) + b.substring(k + 1)).equals(a)) return true;
        return false;
    }
    private String[] words;

    private int chain(int i) {
        int best = 1;
        for (int j = 0; j < words.length; j++) if (isPred(words[j], words[i])) best = Math.max(best, 1 + chain(j));
        return best;
    }

    public int solve(String[] words) {
        this.words = words;
        int ans = 0;
        for (int i = 0; i < words.length; i++) ans = Math.max(ans, chain(i));
        return ans;
    }
}
