import java.util.*;

class Solution {
    public int solve(int[] bits, int[] pattern) {
        int m = pattern.length;
        int[] lps = new int[m];
        int len = 0;
        for (int k = 1; k < m; k++) {
            while (len > 0 && pattern[k] != pattern[len]) len = lps[len - 1];
            if (pattern[k] == pattern[len]) len++;
            lps[k] = len;
        }
        int matched = 0, index = 0, pos = 0;
        while (true) {
            int bit = bits[pos % bits.length];
            pos++;
            index++;
            while (matched > 0 && bit != pattern[matched]) matched = lps[matched - 1];
            if (bit == pattern[matched]) matched++;
            if (matched == m) return index - m;
        }
    }
}
