import java.util.*;

class Solution {
    public int solve(int[] arr) {
        Map<Integer, Integer> cnt = new HashMap<>(), sum = new HashMap<>();
        cnt.put(0, 1);
        sum.put(0, 0);
        int x = 0, total = 0;
        for (int t = 1; t <= arr.length; t++) {
            x ^= arr[t - 1];
            int c = cnt.getOrDefault(x, 0), s = sum.getOrDefault(x, 0);
            total += c * (t - 1) - s;
            cnt.put(x, c + 1);
            sum.put(x, s + t);
        }
        return total;
    }
}
