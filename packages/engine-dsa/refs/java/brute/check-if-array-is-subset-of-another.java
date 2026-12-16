import java.util.*;

class Solution {
    public boolean solve(int[] arr1, int[] arr2) {
        boolean[] used = new boolean[arr2.length];
        for (int i = 0; i < arr1.length; i++) {
            int match = -1;
            for (int j = 0; j < arr2.length; j++) {
                if (!used[j] && arr2[j] == arr1[i]) {
                    match = j;
                    break;
                }
            }
            if (match == -1) {
                return false;
            }
            used[match] = true;
        }
        return true;
    }
}
