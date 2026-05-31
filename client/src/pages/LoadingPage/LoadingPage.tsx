import LoadingElement from '../../components/LoadingElement/LoadingElement';

import styles from './LoadingPage.module.css';

const LoadingPage = () => {
    return (
        <div className={styles.wrapper}>
            <LoadingElement />
        </div>
    );
};

export default LoadingPage;