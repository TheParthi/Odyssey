import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = 0;
        for (int i = 0; i < values.length; i++) n++;
        int[] arr = new int[n];
        int k = 0;
        for (int i = 0; i < values.length; i++) {
            arr[k] = values[i];
            k++;
        }
        return arr;
    }
}
