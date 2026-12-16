import java.util.*;

class Solution {
    public int solve(int[] bits, int[] pattern) {
        int m = pattern.length;
        List<Integer> seen = new ArrayList<>();
        int pos = 0;
        while (true) {
            seen.add(bits[pos % bits.length]);
            pos++;
            int start = seen.size() - m;
            if (start < 0) continue;
            int k = 0;
            while (k < m && seen.get(start + k) == pattern[k]) k++;
            if (k == m) return start;
        }
    }
}
