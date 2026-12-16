import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        List<List<Integer>> buckets = List.of(new ArrayList<>(), new ArrayList<>(), new ArrayList<>());
        int pos = 1;
        for (int v : values) { buckets.get(pos % 3).add(v); pos++; }
        int[] out = new int[values.length];
        int k = 0;
        for (List<Integer> b : buckets) for (int v : b) out[k++] = v;
        return out;
    }
}
