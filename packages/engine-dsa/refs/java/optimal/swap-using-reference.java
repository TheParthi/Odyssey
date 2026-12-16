import java.util.*;

class Box {
    int value;

    Box(int value) {
        this.value = value;
    }
}

class Solution {
    private void swapValues(Box first, Box second) {
        int temp = first.value;
        first.value = second.value;
        second.value = temp;
    }

    public int[] solve(int A, int B) {
        Box a = new Box(A), b = new Box(B);
        swapValues(a, b);
        return new int[] {a.value, b.value};
    }
}
