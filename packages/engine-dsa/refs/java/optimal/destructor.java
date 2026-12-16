class Student {
    int[] ptr;

    Student(int value) {
        ptr = new int[] { value };
    }

    void destroy() {
        ptr = null;
    }
}

class Solution {
    public int solve(int a) {
        Student s = new Student(a);
        int printed = s.ptr[0];
        s.destroy();
        return printed;
    }
}
