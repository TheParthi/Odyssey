import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int left = 0, right = arr.length - 1;
        while (left < right) {
            int held = arr[left];
            arr[left] = arr[right];
            arr[right] = held;
            left++;
            right--;
        }
        return arr;
    }
}
