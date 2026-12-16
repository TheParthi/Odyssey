import java.util.*;

class Solution {
    public String solve(String s, int k) {
        int[] cnt = new int[26];
        long[] last = new long[26];
        Arrays.fill(last, Long.MIN_VALUE / 2);
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        StringBuilder out = new StringBuilder();
        for (int pos = 0; pos < s.length(); pos++) {
            int pick = -1;
            for (int c = 0; c < 26; c++) {
                if (cnt[c] > 0 && pos - last[c] >= k && (pick == -1 || cnt[c] > cnt[pick])) pick = c;
            }
            if (pick == -1) return "";
            out.append((char) ('a' + pick));
            cnt[pick]--;
            last[pick] = pos;
        }
        return out.toString();
    }
}
