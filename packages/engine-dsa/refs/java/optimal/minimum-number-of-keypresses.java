import java.util.*;

class Solution {
    public int solve(String s) {
        int[] cnt = new int[26];
        for (char ch : s.toCharArray()) cnt[ch - 'a']++;
        Arrays.sort(cnt);
        int total = 0;
        for (int i = 0; i < 26; i++) {
            int c = cnt[25 - i];
            if (c == 0) break;
            total += c * (i / 9 + 1);
        }
        return total;
    }
}
