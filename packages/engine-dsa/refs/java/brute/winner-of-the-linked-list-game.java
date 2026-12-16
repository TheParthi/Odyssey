import java.util.*;

class Solution {
    public String solve(int[] values) {
        int[] arr = Arrays.copyOf(values, values.length);
        int even = 0;
        int odd = 0;
        for (int j = 0; j + 1 < arr.length; j += 2) {
            if (arr[j] > arr[j + 1]) even++;
            else odd++;
        }
        if (even > odd) return "Even";
        if (odd > even) return "Odd";
        return "Tie";
    }
}
