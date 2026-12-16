import java.util.*;

class Solution {
    private void swapValues(int[] memory, int x, int y) {
        int temp = memory[x];
        memory[x] = memory[y];
        memory[y] = temp;
    }

    public int[] solve(int A, int B) {
        int[] memory = {A, B};
        int pA = 0, pB = 1;
        swapValues(memory, pA, pB);
        return new int[] {memory[pA], memory[pB]};
    }
}
