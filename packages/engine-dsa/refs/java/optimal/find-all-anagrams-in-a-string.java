import java.util.*;

class Solution {
    public int[] solve(String s, String p) {
        List<Integer> res = new ArrayList<>();
        int m = p.length();
        int[] cnt = new int[26];
        for (char c : p.toCharArray()) cnt[c - 'a']++;
        for (int i = 0; i < s.length(); i++) {
            cnt[s.charAt(i) - 'a']--;
            if (i >= m) cnt[s.charAt(i - m) - 'a']++;
            if (i >= m - 1) {
                boolean zero = true;
                for (int x : cnt) if (x != 0) { zero = false; break; }
                if (zero) res.add(i - m + 1);
            }
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
