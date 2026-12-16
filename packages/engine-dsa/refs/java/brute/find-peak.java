import java.util.*;

class Solution {
    public Result solve(int[] arr) {
        int n = arr.length;
        for (int i = 0; i < n; i++) {
            boolean leftOk = i == 0 || arr[i - 1] < arr[i];
            boolean rightOk = i == n - 1 || arr[i] > arr[i + 1];
            if (leftOk && rightOk) return new Result(arr, i);
        }
        return new Result(arr, -1);
    }
}
