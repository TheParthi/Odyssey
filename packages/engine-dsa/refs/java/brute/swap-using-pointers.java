import java.util.*;

class Solution {
    public int[] solve(int A, int B) {
        int[] memory = {A, B};
        int pA = 0, pB = 1;
        int valueA = memory[pA], valueB = memory[pB];
        memory[pA] = valueB;
        memory[pB] = valueA;
        return new int[]{memory[pA], memory[pB]};
    }
}
