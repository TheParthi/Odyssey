import java.util.*;

class Solution {
    public int[] solve(String s) {
        int[] lps = new int[s.length()];
        for (int i = 1; i < s.length(); i++)
            for (int k = i; k > 0; k--)
                if (s.substring(0, k).equals(s.substring(i - k + 1, i + 1))) { lps[i] = k; break; }
        return lps;
    }
}
