import java.util.*;

class Solution {
    public int solve(int[] arr, int k) {
        int found = -1;
        for (int i = 0; i < arr.length; i++) {
            if (arr[i] == k && found == -1) found = i;
        }
        return found;
    }
}
