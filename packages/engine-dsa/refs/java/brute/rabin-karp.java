import java.util.*;

class Solution {
    public int[] solve(String pat, String txt) {
        int m = pat.length(), n = txt.length();
        List<Integer> res = new ArrayList<>();
        for (int i = 0; i + m <= n; i++) {
            int j = 0;
            while (j < m && txt.charAt(i + j) == pat.charAt(j)) j++;
            if (j == m) res.add(i);
        }
        int[] out = new int[res.size()];
        for (int i = 0; i < out.length; i++) out[i] = res.get(i);
        return out;
    }
}
