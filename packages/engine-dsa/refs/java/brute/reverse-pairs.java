import java.util.*;

class Solution {
    public int solve(int[] a) {
        long count = 0;
        for (int i = 0; i < a.length; i++)
            for (int j = i + 1; j < a.length; j++)
                if ((long) a[i] > 2L * a[j]) count++;
        return (int) count;
    }
}
