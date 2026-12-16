import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        Map<Integer, Integer> freq = new LinkedHashMap<>();
        for (int v : values) freq.merge(v, 1, Integer::sum);
        int[] out = new int[freq.size()];
        int k = 0;
        for (int c : freq.values()) out[k++] = c;
        return out;
    }
}
