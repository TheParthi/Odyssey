import java.util.*;

class Solution {
    public boolean solve(int[] arr, int k) {
        for (int i = 0; i < arr.length; i++)
            for (int j = i + 1; j < arr.length; j++) if (arr[i] == arr[j] && j - i <= k) return true;
        return false;
    }
}
