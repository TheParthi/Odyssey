import java.util.*;

class Solution {
    public int[] solve(String text, String pattern) {
        String s = pattern + "$" + text;
        int m = pattern.length();
        int[] z = new int[s.length()];
        List<Integer> res = new ArrayList<>();
        for (int i = 1; i < s.length(); i++) {
            while (i + z[i] < s.length() && s.charAt(z[i]) == s.charAt(i + z[i])) z[i]++;
            if (z[i] == m) res.add(i - m - 1);
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
