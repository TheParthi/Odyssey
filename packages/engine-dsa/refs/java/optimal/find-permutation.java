import java.util.*;

class Solution {
    public int[] solve(String s) {
        int n = s.length() + 1;
        int[] perm = new int[n];
        for (int v = 0; v < n; v++) perm[v] = v + 1;
        int i = 0;
        while (i < s.length()) {
            if (s.charAt(i) == 'I') { i++; continue; }
            int j = i;
            while (j < s.length() && s.charAt(j) == 'D') j++;
            for (int lo = i, hi = j; lo < hi; lo++, hi--) { int t = perm[lo]; perm[lo] = perm[hi]; perm[hi] = t; }
            i = j;
        }
        return perm;
    }
}
