import java.util.*;

class Solution {
    public boolean solve(int[] arr, int k) {
        Map<Integer, Integer> last = new HashMap<>();
        for (int i = 0; i < arr.length; i++) {
            Integer j = last.get(arr[i]);
            if (j != null && i - j <= k) return true;
            last.put(arr[i], i);
        }
        return false;
    }
}
