import java.util.*;

class Solution {
    public int solve(String s, int count) {
        int answer = 0;
        for (int u = 1; u <= 26; u++) {
            long len = (long) u * count;
            if (len > s.length()) break;
            int[] freq = new int[26];
            int exact = 0;
            for (int j = 0; j < s.length(); j++) {
                int a = s.charAt(j) - 'a';
                freq[a]++;
                if (freq[a] == count) exact++;
                else if (freq[a] == count + 1) exact--;
                int i = j - (int) len;
                if (i >= 0) {
                    int b = s.charAt(i) - 'a';
                    freq[b]--;
                    if (freq[b] == count) exact++;
                    else if (freq[b] == count - 1) exact--;
                }
                if (exact == u) answer++;
            }
        }
        return answer;
    }
}
