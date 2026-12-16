import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : arr) freq.merge(x, 1, Integer::sum);
        List<Integer> keys = new ArrayList<>(freq.keySet());
        keys.sort((a, b) -> !freq.get(a).equals(freq.get(b)) ? freq.get(b) - freq.get(a) : Integer.compare(a, b));
        int[] out = new int[arr.length];
        int k = 0;
        for (int key : keys) for (int c = 0; c < freq.get(key); c++) out[k++] = key;
        return out;
    }
}
