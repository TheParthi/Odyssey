import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        Map<Integer, Integer> freq = new HashMap<>();
        for (int x : arr) {
            freq.merge(x, 1, Integer::sum);
        }
        Integer[] out = new Integer[arr.length];
        for (int i = 0; i < arr.length; i++) {
            out[i] = arr[i];
        }
        Arrays.sort(out, (a, b) -> {
            int fa = freq.get(a);
            int fb = freq.get(b);
            if (fa != fb) {
                return fb - fa;
            }
            return Integer.compare(a, b);
        });
        int[] res = new int[arr.length];
        for (int i = 0; i < res.length; i++) {
            res[i] = out[i];
        }
        return res;
    }
}
