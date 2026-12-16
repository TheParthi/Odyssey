import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        Set<Integer> seen = new HashSet<>();
        int[] out = new int[arr.length];
        int len = 0;
        for (int x : arr) {
            if (!seen.add(x)) continue;
            out[len++] = x;
        }
        return Arrays.copyOf(out, len);
    }
}
