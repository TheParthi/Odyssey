import java.util.*;

class Solution {
    static int[] swapCopies(int x, int y) {
        return new int[]{y, x};
    }
    public int[] solve(int A, int B) {
        int[] pair = swapCopies(A, B);
        A = pair[0];
        B = pair[1];
        return new int[]{A, B};
    }
}
