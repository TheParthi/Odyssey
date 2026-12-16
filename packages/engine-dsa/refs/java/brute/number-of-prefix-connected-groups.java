import java.util.*;

class Solution {
    public int solve(String[] words, int k) {
        int n = words.length, groups = 0;
        for (int i = 0; i < n; i++) {
            if (words[i].length() < k) continue;
            String pre = words[i].substring(0, k);
            boolean seenBefore = false;
            int later = 0;
            for (int j = 0; j < n; j++) {
                if (j == i || words[j].length() < k || !words[j].substring(0, k).equals(pre)) continue;
                if (j < i) seenBefore = true;
                else later++;
            }
            if (!seenBefore && later > 0) groups++;
        }
        return groups;
    }
}
