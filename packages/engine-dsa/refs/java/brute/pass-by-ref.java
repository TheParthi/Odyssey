import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] temp = new int[arr.length];
        for (int i = arr.length - 1, k = 0; i >= 0; i--, k++) temp[k] = arr[i];
        for (int i = 0; i < arr.length; i++) arr[i] = temp[i];
        return arr;
    }
}
