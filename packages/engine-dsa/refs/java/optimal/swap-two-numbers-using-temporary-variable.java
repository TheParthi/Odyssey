import java.util.*;

class Solution {
    public int[] solve(int A, int B) {
        int temp = A;
        A = B;
        B = temp;
        return new int[] { A, B };
    }
}
