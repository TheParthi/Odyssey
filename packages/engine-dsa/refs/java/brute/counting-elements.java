import java.util.*;

class Solution {
    public int solve(int[] arr) {
        int count = 0;
        for (int i = 0; i < arr.length; i++) {
            for (int j = 0; j < arr.length; j++) {
                if (arr[j] == arr[i] + 1) {
                    count++;
                    break;
                }
            }
        }
        return count;
    }
}
