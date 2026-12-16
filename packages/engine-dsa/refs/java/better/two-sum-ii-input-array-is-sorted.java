import java.util.*;

class Solution {
    public int[] solve(int[] numbers, int target) {
        for (int i = 0; i < numbers.length; i++) {
            int need = target - numbers[i];
            int lo = i + 1, hi = numbers.length - 1;
            while (lo <= hi) {
                int mid = (lo + hi) >>> 1;
                if (numbers[mid] == need) return new int[]{i + 1, mid + 1};
                else if (numbers[mid] < need) lo = mid + 1;
                else hi = mid - 1;
            }
        }
        return new int[0];
    }
}
