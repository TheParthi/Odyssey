import java.util.*;

class Solution {
    public int[] solve(int[] poly1, int[] poly2) {
        int[] out = new int[poly1.length + poly2.length - 1];
        for (int i = 0; i < poly1.length; i++)
            for (int j = 0; j < poly2.length; j++) out[i + j] += poly1[i] * poly2[j];
        return out;
    }
}
