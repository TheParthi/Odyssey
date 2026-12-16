import java.util.*;

class Solution {
    public int solve(int[] arrival, int[] departure) {
        int[] arr = arrival.clone(), dep = departure.clone();
        Arrays.sort(arr);
        Arrays.sort(dep);
        int i = 0, j = 0, on = 0, most = 0;
        while (i < arr.length) {
            if (arr[i] <= dep[j]) {
                on++;
                most = Math.max(most, on);
                i++;
            } else {
                on--;
                j++;
            }
        }
        return most;
    }
}